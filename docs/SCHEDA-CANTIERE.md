# SCHEDA CANTIERE

> La memoria viva fra i cervelli. La tiene il **cervello di cantiere**; le
> chiusure di registro le firma **ZCode**; gli esecutori non la toccano. Ogni
> riga porta una data e, dove esiste, una ricevuta (sha). Regola: quello che
> non sta in questa scheda o in un commit spinto non è successo.
>
> Aggiornata: **4/9/2026, sera** (cervello 2, prima scrittura).
> Base: `origin/main` a 0d29199d.

## 1. Il ponte

| cosa | stato misurato | quando |
|---|---|---|
| `origin/main` | 0d29199d (4/9 22:52). Tre commit dopo 7eeda6c0: 44c49185 (lettera del cervello 2), 807cdea2 (**HOTFIX urgente, incarico 162**: il segno del lucchetto girato in produzione), 0d29199d (guardia dei tetti ancorata a inizio riga, 162-b) | 4/9 23:30 |
| checkout canonico Linux | `main` a 6922eb9f, **122 commit indietro** da origin/main, con un file non tracciato di un'altra sessione (`tests/premi-corsa-289.mock-test.ts`); le misure del cervello si fanno su `origin/main`, non sull'albero | 4/9 sera |
| **produzione immaginia.com** | ⛔ **503 `DEPLOYMENT_PAUSED`**. Vercel ha sospeso i progetti del team alle 22:33 del 4/9 al 100 % del budget on-demand (10,07 $); sospesi anche `semplificatostia-it` e `trae_saas_mlct`. Riprende solo con un gesto di Marco sul pannello Vercel. L'hotfix 807cdea2 è stato spinto alle 22:45, **dopo** la sospensione: se sia stato costruito e cosa servirà alla ripresa lo dice la lista Deployments, non il repo. Finché è sospesa risponde 503 a ogni richiesta, e i cron di `vercel.json` (`/api/cron/storage` alle 3:00, `/api/cron/cestino` alle 4:00) sono richieste: stanotte, ragionevolmente, non girano | curl, 4/9 23:24 |
| costo Vercel del ciclo 14/8→14/9 | 30,13 $ totali; **Build CPU 107 h = 22,47 $** (75 % dell'infrastruttura); Fluid CPU 43 h = 5,54 $; credito incluso 20 $ esaurito; on-demand 10,13 $. Dal 29/8 le giornate costano 3-5 $ contro 0,5-1 $ prima | pannello Usage, 4/9 sera |
| CRON_SECRET / cestino notturno | presente, cancello chiuso con chiave configurata (verifica sul vivo di ZCode, 4/9) | lettera 44c49185 |
| BETA_OPEN_ACCESS | `false` su production (chiusura beta decisa da Marco) | lettera 44c49185 |

## 2. Prese (chi ha cosa)

| chi | incarico / voci | lettera | ramo | stato | ricevuta |
|---|---|---|---|---|---|
| Gemello 1 (editor/UI) | 132 (giorno/notte, 3 tranche), 201, 200, DXF (metà della 29), as-any tranche 3, discesa della 292 | `docs/PROMPT-GEMELLO-1-RIPARTENZA.md` (7eeda6c0) | nessun ramo spinto dopo la lettera (rami remoti più recenti: 1/9) | ripartito il 4/9 | — |
| Gemello 2 (server) | migratore canonico a tranche (tranche 0 = la mappa, solo documento); poi ingrandisci/OPERAZIONI_CARE, TTS 257, registro app 255, regali quota 161 | `docs/PROMPT-GEMELLO-2-RIPARTENZA.md` (7eeda6c0) | nessun ramo spinto dopo la lettera | ripartito il 4/9 | — |
| ZCode | incarico 162 (hotfix lucchetto) e 162-b (guardia dei tetti) | — | direttamente su main | consegnati | 807cdea2, 0d29199d |
| Cervello 2 | debiti di scheda; poi le misure per 56, 39, 257 | `docs/PROMPT-CERVELLO-CANTIERE-RIPARTENZA.md` (44c49185) | `cervello/scheda-cantiere` (da 0d29199d) | in corso | questo file |

## 3. Bloccate (nessuna lettera, nessun ramo)

| voce | perché | si sblocca quando |
|---|---|---|
| 128 | dipende dal migratore canonico | ZCode lo dichiara, a migratore consegnato |
| 129 (Gallery dei prompt, privata) | idem | idem |
| 293 (accensione della condivisione 248) | idem | idem |

## 4. Arresti

| cosa | ricevuta dell'arresto | stato |
|---|---|---|
| Flash 94, 96, 99, 100, 101, 102, 104 | `docs/ARRESTO-FLASH-94-104.md` | **chiusi come persi** (decisione di Marco, 4/9) |
| 121 | **mancante.** La lettera la chiama «arresto 121»; nel registro la voce 121 (font Unicode e preflight KDP sul runtime finale) è 🟡 PARZIALE e il passo aperto è una misura su anteprima Vercel; come numero d'incarico, 121 non compare in nessun commit. Chi l'ha fermata scriva misura e perché | aperto → ZCode |
| 129 | **mancante come riga.** Il perché è noto e scritto (bloccata dal migratore canonico, lettere 7eeda6c0 e 44c49185); manca la riga d'arresto con la misura di partenza | aperto → ZCode |

## 5. Debiti di scheda

| debito | stato 4/9 |
|---|---|
| ricevute Flash 94-104 mai incollate | chiuso con arresto (sezione 4) |
| arresti 121 e 129 senza ricevuta | aperto, chiesto a ZCode |

## 6. Da segnalare a ZCode

| # | cosa | prova |
|---|---|---|
| 1 | Corrispondenza incarico → voce dei sette Flash, se la possiede; nessuna riga di registro chiusa citando quei numeri | `docs/ARRESTO-FLASH-94-104.md` |
| 2 | Ricevute degli arresti 121 e 129 | sezione 4 |
| 3 | Il costo Vercel è il ritmo del cantiere: **48 degli ultimi 120 commit su main toccano solo `docs/` o `.md`** e ognuno, se spinto da solo, ha fatto una build intera; **22 rami** spinti dal 14/8 hanno fatto altrettante anteprime, se le anteprime sono accese (predefinito Vercel); `vercel.json` non ha `ignoreCommand`. In `src/` la cartella `docs/` compare solo in commenti e stringhe, e `ROADMAP.md` alimenta `/roadmap` soltanto attraverso `src/lib/lavori-pubblici.generato.ts`, un file **committato** che `next build` non rigenera (`build` è `next build` nudo; il generatore è `npm run lavori:pubblici`, a parte): saltare le build dei commit che toccano solo `docs/` e `*.md` non cambia il sito. Cosa spegnere lo decide Marco; lo esegue chi pubblica | `git log`, `for-each-ref`, `vercel.json`, `git grep`, `package.json` — 4/9 sera |
| 4 | L'hotfix 807cdea2 è arrivato dopo la sospensione: alla ripresa, verificare sul vivo che il lucchetto sia quello giusto prima di dichiararlo online | sezione 1 |

## 7. Le prossime lettere (dopo le code in corso)

| voce | stato della misura |
|---|---|
| 56 (categoria derivata, nomi piani, miniature in `public/`) | stimata mezza giornata dal primo cervello; da rimisurare sui file prima della lettera |
| 39 (upscale, col peso per OPERAZIONI_CARE) | non misurata |
| 257 (TTS) | già in coda a Gemello 2 (7eeda6c0): una lettera nuova solo se quella non basta |

## 8. Diario della scheda

| quando | chi | cosa |
|---|---|---|
| 4/9 sera | cervello 2 | prima scrittura su 0d29199d; arresto dei sette Flash; produzione sospesa da Vercel e hotfix 162 dopo la sospensione registrati; debiti 121/129 passati a ZCode |
