# L'ORDINE DEL GIRO DEL 29/9: 15 lettere per Gemello 1, 15 per Gemello 2
**Scritto dal Cervello il 29/9/2026 · main a `7b33b9a4`**

In tutto **30 lettere**: **16 nuove** del Cervello (480-490, 492-495, 497), la **464** del Cervello (scritta il 27/9), la **343** del 12/9 con una postilla del Cervello, e **12 di ZCode** già scritte e mai partite (421-427, 450-454).

**Le lettere 491 e 496 del primo zip sono RITIRATE**: non si committano e non si incollano. La 491 chiedeva lo split dell'audio, che esiste già (`video/page.tsx:2155`). La 496 chiedeva il DXF, che aspetta una decisione di Marco (voce 29). Al loro posto ci sono la **497** e la **343**.

Visibili nel prodotto: Gemello 1 **10/15**, Gemello 2 **8/15**.

## PRIMA DI INCOLLARE, in quest'ordine
1. **ZCode committa i file del giro** in `docs/`, in **un solo commit**: le 16 lettere nuove, la 464, le due postille (452 e 343) e questo ordine. Un solo commit vuol dire una sola build Vercel.
2. **ZCode fonde la 463 + 463-bis**, con il tetto dei moduli a **141.902**. La 464 ne ha bisogno.
3. **Gemello 2 spinge su origin i suoi tre rami locali** (claude/195-crollo, claude/283-cartella, gemello/277-tranche-2b). Prima di tutto.
4. **Gli incarichi 49, 50, 51**: non incollarli finché non si sa chi li ha scritti.

## COME SI INCOLLA
- Una riga per lettera, **nell'ordine** delle tabelle qui sotto.
- Ogni lettera controlla da sola la sua base. Se si ferma lì (la colonna «Dipende da»), il Gemello passa alla successiva: **rimettila in coda alla fine**.

## GEMELLO 1

| # | Lettera | Cosa | Tipo | Scritta da | Dipende da |
| --- | --- | --- | --- | --- | --- |
| 1 | **425** | l'avviso delle due schede aperte | visibile | ZCode | — |
| 2 | **451** | giapponese, coreano e cinese senza quadratini | visibile | ZCode | — |
| 3 | **464** | i segnaposto delle cornici a richiesta | invisibile | Cervello | la fusione di 463 + 463-bis |
| 4 | **480** | il pannello Modelli trova, filtra e dice i nomi (recupero del ramo 246, voce 141) | visibile | Cervello | — |
| 5 | **426** | le pagine modello in cinque lingue | visibile | ZCode | — |
| 6 | **481** | le tre griglie preimpostate (recupero del ramo 283, incarico 355, voce 155) | visibile | Cervello | — |
| 7 | **427** | il photobook si monta | visibile | ZCode | — |
| 8 | **482** | la trama del testo torna quando riapri il progetto: la prova che manca (voce 213) | invisibile | Cervello | — |
| 9 | **423** | il raster diventa cancello | invisibile | ZCode | — |
| 10 | **483** | il preavviso di 30 giorni prima di un aumento si vede (voce 102) | visibile | Cervello | — |
| 11 | **453** | un ingresso solo per l'AI (parti 2 e 3) | visibile | ZCode | — |
| 12 | **485** | sei moduli scritti, provati e mai montati: montare, tenere o togliere (tranche 0) | invisibile | Cervello | — |
| 13 | **484** | il vettoriale generato dall'AI arriva modificabile (voce 60, incarico 150) | visibile | Cervello | — |
| 14 | **486** | le cornici passano da 8 a 41 forme, senza pesare sull'apertura (voce 188) | visibile | Cervello | la fusione della 464 |
| 15 | **487** | tre pulizie piccole e vere: una variabile non registrata, una rotta montata due volte, un commento falso | invisibile | Cervello | — |

## GEMELLO 2

| # | Lettera | Cosa | Tipo | Scritta da | Dipende da |
| --- | --- | --- | --- | --- | --- |
| 1 | **421** | i crediti diventano legge (prima parte) | visibile | ZCode | — |
| 2 | **488** | i preferiti della libreria creativa (recupero del tuo ramo 323, voce 138) | visibile | Cervello | — |
| 3 | **424** | la provenienza non muore (con migrazione) | invisibile | ZCode | migrazione |
| 4 | **490** | i 40 modelli rimasti sul ripiego prendono la loro categoria di mercato (voce 261) | visibile | Cervello | — |
| 5 | **422** | la valvola da 100 € (budget di prodotto) | invisibile | ZCode | — |
| 6 | **497** | ventotto `as any` se ne vanno con tipi veri, e il tetto scende (voce 42, tranche 4) | invisibile | Cervello | — |
| 7 | **450** | il costo di ogni immagine al momento (con migrazione) | invisibile | ZCode | migrazione |
| 8 | **493** | il cancello misura il CSS vero dell'editor e vede le modifiche non committate | invisibile | Cervello | — |
| 9 | **452** | il libro collaborativo per gli invitati (con migrazione) | visibile | ZCode + postilla del Cervello | migrazione |
| 10 | **489** | l'ordine della colonna Elementi diventa il dato vero (voce 299) | visibile | Cervello | la fusione della 488 |
| 11 | **492** | alzare una quota AI è un gesto del solo superuser (voce 161) | invisibile | Cervello | — |
| 12 | **454** | da dove arrivano gli iscritti (con migrazione) | visibile | ZCode | migrazione |
| 13 | **495** | carta e griglie stampabili, prima parte (voce 56) | visibile | Cervello | — |
| 14 | **494** | i rami fermi: cosa è già in main, cosa si fonde, cosa si chiude (tranche 0) | invisibile | Cervello | — |
| 15 | **343** | «Le migliori»: la tua selezione col prompt accanto (con migrazione) | visibile | lettera del 12/9 + postilla del Cervello | la fusione di 450 e 453 (con migrazione) |

## PER ZCODE: la fusione di ogni ricevuta
1. Ramo e sha su origin, poi `git diff --stat`: tutto dentro il territorio della lettera.
2. Il cancello: **nessun FAIL nuovo** rispetto alla base. Le prove unitarie: 0 falliti.
3. Le schermate sono **nel ramo** (`git ls-tree docs/prove/<n>/`).
4. I tetti: nessuno sale. Ogni conto è scritto per intero.
5. **Le cinque lettere con migrazione** (424, 450, 452, 454, 343) si fondono **una alla volta**, e il numero della migrazione si rinumera alla fusione, se serve.
6. **Tre file sono toccati da più lettere, in punti diversi**:
   - `check-quality-budgets.mjs`: la 464 i due totali, la 493 il CSS e la guardia, la 497 la riga `as any`;
   - `shape-sidebar.tsx`: la 488, poi la 489, che aspetta la 488;
   - `route.ts`: la 487 toglie il doppione `/vettoriale`, la 343 aggiunge una riga di montaggio.
7. Dopo ogni fusione il Cervello rifà la misura sul box.

---

# LE RIGHE DA INCOLLARE

## Gemello 1

**1 · LETTERA 425**
```
Esegui la LETTERA 425. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-425-avviso-due-schede.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**2 · LETTERA 451**
```
Esegui la LETTERA 451. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-451-font-cjk.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**3 · LETTERA 464**
```
Esegui la LETTERA 464. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-464-segnaposto-a-richiesta.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**4 · LETTERA 480**
```
Esegui la LETTERA 480. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-480-modelli-ricerca.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**5 · LETTERA 426**
```
Esegui la LETTERA 426. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-426-modelli-cinque-lingue.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**6 · LETTERA 481**
```
Esegui la LETTERA 481. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-481-griglie-preimpostate.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**7 · LETTERA 427**
```
Esegui la LETTERA 427. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-427-photobook-si-monta.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**8 · LETTERA 482**
```
Esegui la LETTERA 482. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-482-trama-riapertura.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**9 · LETTERA 423**
```
Esegui la LETTERA 423. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-423-raster-permanente.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**10 · LETTERA 483**
```
Esegui la LETTERA 483. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-483-preavviso-si-vede.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**11 · LETTERA 453**
```
Esegui la LETTERA 453. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-453-voce-61-tranche-2-3.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**12 · LETTERA 485**
```
Esegui la LETTERA 485. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-485-moduli-senza-ingresso.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**13 · LETTERA 484**
```
Esegui la LETTERA 484. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-484-vettoriale-modificabile.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**14 · LETTERA 486**
```
Esegui la LETTERA 486. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-486-cornici-quaranta.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**15 · LETTERA 487**
```
Esegui la LETTERA 487. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-487-igiene.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

## Gemello 2

**1 · LETTERA 421**
```
Esegui la LETTERA 421. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-421-crediti-tranche-1.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**2 · LETTERA 488**
```
Esegui la LETTERA 488. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-488-preferiti-libreria.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**3 · LETTERA 424**
```
Esegui la LETTERA 424. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-424-provenienza-storicizza.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**4 · LETTERA 490**
```
Esegui la LETTERA 490. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-490-categorie-mercato.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**5 · LETTERA 422**
```
Esegui la LETTERA 422. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-422-budget-prodotto.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**6 · LETTERA 497**
```
Esegui la LETTERA 497. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-497-as-any-tranche-4.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**7 · LETTERA 450**
```
Esegui la LETTERA 450. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-450-voce-117-strada-b.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**8 · LETTERA 493**
```
Esegui la LETTERA 493. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-493-cancello-css-guardia.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**9 · LETTERA 452**
```
Esegui la LETTERA 452. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-452-libro-collaborativo-invitati.md insieme alla POSTILLA-452 (git show origin/main:docs/POSTILLA-452-autore-e-ruoli-dal-server.md): dove si toccano vale la postilla. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**10 · LETTERA 489**
```
Esegui la LETTERA 489. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-489-ordine-elementi.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**11 · LETTERA 492**
```
Esegui la LETTERA 492. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-492-quote-superuser.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**12 · LETTERA 454**
```
Esegui la LETTERA 454. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-454-campagna-registrazione.md. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```

**13 · LETTERA 495**
```
Esegui la LETTERA 495. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-495-carta-stampabile.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**14 · LETTERA 494**
```
Esegui la LETTERA 494. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-494-rami-fermi.md — segui tutto quello che dice, poi consegna la ricevuta a Marco.
```

**15 · LETTERA 343**
```
Esegui la LETTERA 343. Leggila con: git fetch -q origin && git show origin/main:docs/LETTERA-343-le-migliori-del-creatore.md insieme alla POSTILLA-343 (git show origin/main:docs/POSTILLA-343-le-migliori-al-main-di-oggi.md): dove si toccano vale la postilla, e la postilla contiene tutte le regole del giro. Valgono anche le regole di casa: il push del tuo ramo è obbligatorio; è vietato push, merge o commit su main; solo i file del territorio (mai git add -A); le prove girano sullo sha finale dopo l'ultimo commit; la ricevuta riporta tutte le righe FAIL del cancello. Poi consegna la ricevuta a Marco.
```
