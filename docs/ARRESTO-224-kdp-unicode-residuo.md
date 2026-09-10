# LETTERA 224 — ARRESTO: la voce 121 è già coperta dalla 175 (fusa il 5/9); il residuo non è eseguibile da Gemello 2

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce 121,
> «Collaudare font Unicode e preflight KDP sul runtime finale», chiesta da Marco il 12/8.

## IN BREVE (per Marco)
- La 175 è dentro main: `e98a97e0a` «Fuso 175-kdp-unicode» e `8750cfe5b` del 5/9 (+86 righe di
  misura, +63 righe di prova, 2 prove verdi). Il codice KDP era già a posto: la 175 lo ha
  MISURATO e ha chiuso l'unico buco (manifest dei sette Noto ↔ file su disco, byte e SHA-256).
- Quel che resta (ROADMAP:1095: «Restano benchmark nell'anteprima Vercel e prova di stampa») non
  si fa sul box a zero servizi: serve un deploy di anteprima su Vercel e un ordine di stampa KDP.
- Nessuna lettera per Gemello 2. Il cervello decide se segnare la 121 «residuo fuori dal codice».

## La misura che lo dimostra
| cosa | dove | misura |
|---|---|---|
| La voce | ROADMAP:1095 | «Core implementato: sette famiglie Noto TTF/OFL… preflight su pagine, trim/bleed, safe area, gutter, link e glifi. I font statici pesano circa 52 MiB; un PDF Unicode da 456 pagine ha toccato circa 476 MiB nel banco locale. Restano benchmark nell'anteprima Vercel e prova di stampa. PDF/X, CMYK e crocini restano futuri» |
| La fusione | `git log origin/main --grep=175` | `e98a97e0a` 5/9 «Fuso 175-kdp-unicode»; `8750cfe5b` 5/9: `docs/MISURA-175-kdp-unicode.md` (+86), `tests/font-manifest-disco-175.test.ts` (+63) |
| Il verdetto della 175 | `docs/MISURA-175-kdp-unicode.md` | 54.499.720 byte ≈ 51,98 MiB, SHA-256 7/7; «KDP nel codice È un profilo… i controlli vivono già in tre punti del flusso» |
| I tre punti | `planner-spec.ts:476`, `planner-preflight.ts:37,109`, `src/lib/server/planner-export.ts:112` | `validatePlannerSpec` (link KDP, orizzontale, tetto 500 pagine); `preflightPlanner` + `inspectPlannerPdfBinary` (chiamato dallo Studio a `planner-studio-dialog.tsx:969`); `renderPlannerPdfOnServer` con font riverificati |
| Le prove oggi | `tests/` | `planner-preflight` 5, `planner-fonts` 5, `planner-font-pdf` 2, `font-manifest-disco-175` 2; `planner-server-export.test.ts:375` «genera davvero i PDF da 91 e 456 pagine» (timeout 120 s), `:400` «l'export KDP server conserva il QR ma forza l'assenza di link» |
| Script KDP | `scripts/` | nessun `*kdp*`, nessun `*unicode*` (misurato con `ls-tree`) |
| Il residuo vero | `src/app/api/[[...route]]/route.ts:85` | `export const maxDuration = 60`: il catch-all che serve anche `planner-export`. La prova locale concede 120 s ai 456 pagine; se su Vercel servono più di 60 s o più della memoria della funzione lo dice SOLO un'anteprima Vercel |

## Cosa resterebbe, e a chi
1. **Marco / cervello**: una corsa di `/api/planner/export` su un deploy di anteprima con lo spec
   Unicode da 456 pagine; dai log di Vercel: durata e memoria di picco. Se > 60 s o oltre la
   memoria: decisione (rotta dedicata con `maxDuration` più alto — dipende dal piano Vercel — oppure
   tetto pagine per l'export server). Nessun codice prima del numero.
2. **Marco**: la prova di stampa (ordine KDP di un PDF `kdp-6x9` prodotto dal server).
3. Il cervello valuta se la riga ROADMAP:1095 va riscritta: «Restano» è vero ma è fuori dal codice.

Condizione per riaprire una lettera a Gemello 2: un numero dall'anteprima Vercel che sfora.
L'arresto con la misura è una consegna. Sul box git si lancia come utente immaginia —
`sudo -n -u immaginia git …`.
