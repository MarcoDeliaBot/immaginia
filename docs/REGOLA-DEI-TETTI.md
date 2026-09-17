# REGOLA-DEI-TETTI — censimento e stato (voce 0, tranche 0)

Scritta il 17/9/2026 su `origin/main` @ `2deb813c`. Zero codice toccato, zero
tetti cambiati.

## ⚠️ La premessa della lettera è caduta: la regola ESISTE

La lettera parte da «non esiste una regola scritta». **Falso dal 1/9/2026**:
la regola c'è, scritta per intero in `scripts/check-quality-budgets.mjs:460-505`
(«LA REGOLA DEI TETTI — incarico 49»), ed è **viva**: `tests/tetti-regola.test.ts`
(3/3, rilanciata oggi) arrossisce se un tetto cambia senza la motivazione
nella forma scritta. Il registro cantiere da cui la lettera nasce descrive lo
stato ANTERIORE all'incarico 49 — lo dice la stessa intestazione della prova.

Questo documento fa quindi ciò che resta da fare: **il censimento** (mai fatto,
punto 1), **la specie** di ogni tetto secondo la regola esistente (punto 2), la
regola stessa riportata (punto 3 — non una nuova: quella c'è), e **i casi che
la regola non copre** (punto 4 — qui è il valore vero di questa misura).

---

## 1. Il censimento (15 tetti — il cap della lettera è scattato)

I tetti numerici vivono quasi tutti in `scripts/check-quality-budgets.mjs`
(gate: `npm run test:budgets`). Ordinati per «quante volte è cambiato», con il
conteggio tratto dalle storie scritte nei commenti del file e dalla traccia
`tetto:` nei messaggi di commit (25 commit la portano; `git log -S` sul solo
valore attuale conta male, perché perde i passi intermedi):

| # | tetto | file:riga | valore | mosse documentate | specie |
|---|---|---|---|---|---|
| 1 | use-editor.ts | check-quality-budgets.mjs:595 | 2.110 righe | ~11 (nono, decimo, undicesimo split e i precedenti) | cricchetto che scende («il tetto segue la misura») |
| 2 | peso totale apertura editor (gzip) | :1745 | 524.500 B | 3-4 (518.000 → 520.000 → 527.500 → 524.500) | sale coi costi accettati, poi scende sul misurato |
| 3 | peso totale apertura editor (raw) | :1711 | 1.701.500 B | 2-3 (1.690.000 → 1.720.000 → 1.701.500) | idem — ⚠️ la coppia si muove INSIEME (art. 4), non è vero che il raw sia fermo dal 9/8 |
| 4 | social.ts | :649 | 1.082 righe | 5 elencate nel commento (1.129 → 1.118 → 1.121 → 1.110 → 1.094 → 1.082) | cricchetto che scende a ogni estrazione |
| 5 | properties-panel.tsx | :606 | 1.108 righe | 7 estrazioni; poi **congelato di proposito** («si stringe quando si sarà assestato — mai si alza») | congelato — specie NON prevista dagli articoli (vedi §4) |
| 6 | API admin.ts | :657 | 1.040 righe | 4 elencate (1.226 → 1.146 → 1.094 → 1.040) | cricchetto |
| 7 | pannello Admin page.tsx | :666 | 674 righe | 4 elencate (1.062 → 911 → 674) | cricchetto |
| 8 | asserzioni `as any` | :503 | 110 | 2-3 (238 → 110; misurato 107 sotto tetto) | cricchetto |
| 9 | JS iniziale rotta editor (raw) | :1791 | 408.000 B | 1 nota | sale coi costi accettati |
| 10 | moduli client rotta editor (raw) | :1446 | 409.000 B | 1 | idem |
| 11 | moduli client rotta editor (gzip) | :1448 | 147.000 B | 1 | idem |
| 12 | CSS iniziale rotta editor (raw) | :1793 | 368.000 B | 1 | idem |
| 13 | CSS iniziale rotta editor (gzip) | :1792 | 30.000 B | 1 | idem |
| 14 | JS iniziale rotta dashboard (raw) | :1831 | 715.500 B | 1 | idem |
| 15 | soppressioni `@ts-ignore` | :504 | **0** | 0 (nato a zero) | binario a zero — specie NON prevista (vedi §4) |

**Oltre il quindicesimo** (dichiarato, non censiti): `disabilitazioni ESLint` ≤
50 (:514); i binari «chunk dichiarati trovati» (:436) e «pezzi di dizionario
registrati» (:455); il gate d'egress del database (`db-egress-audit.mjs
--gate`, dentro `test:budgets`); le tre soglie di copertura in `package.json`
(95 % righe / 90 % funzioni / 85 % rami — fuori dal file dei budget); il gate
warning della build (`test:warnings`); e i numeri di **politica** che non
fanno fallire una build (i freni 20 segnalazioni/giorno, il titolo landing a
60 caratteri, le 334 prove e2e di STATO.html).

## 2. La regola ESISTENTE, riportata (incarico 49, `check-quality-budgets.mjs:460`)

1. **Scende da solo.** Una cura che toglie righe o byte incassa il margine
   nella STESSA consegna: il margine lasciato libero è un permesso che si
   concede da solo.
2. **Sale solo motivato, e la decisione è di Marco.** Due scritture nello
   stesso commit: il commento `perché:` accanto al numero (voce/commit, e se è
   un ponte la scadenza) + la riga `tetto: <etichetta> <vecchio> → <nuovo> —
   <perché> (voce <n>)` nel messaggio. Cambiare in silenzio non è cambiare.
3. **Nessun tetto nasce senza margine:** il doppio dell'oscillazione misurata
   su due build pulite di fila (gzip editor: 1 B; raw: ±130 B).
4. **Le coppie sulla stessa cosa si dichiarano insieme:** raw e gzip si
   muovono nello stesso commit, e la riga `tetto:` nomina entrambi anche
   quando uno resta fermo.

La tiene viva `tests/tetti-regola.test.ts` (3/3 oggi): tetto cambiato senza
`perché:` accanto al numero, o senza la riga `tetto:` nel messaggio → rosso.

## 3. I casi che la regola NON copre (il valore di questa misura)

1. **Il congelato di proposito non è una specie degli articoli.**
   `properties-panel.tsx` sta a 1.108 «mai si alza» per decisione scritta, ma
   gli articoli parlano solo di salire motivato e scendere da solo: nessuno
   dice chi, come e quando può DICHIARARE un congelamento — e oggi è successo
   una volta, per via commentata ma fuori dalla forma della regola.
2. **Il cricchetto incassato su ramo non fuso.** La discesa di social.ts
   (1.094 → 1.082, voce 272) è nata su un ramo mai fuso: main non l'aveva
   incassata (lo dice l'intestazione della prova). Gli articoli non dicono
   quale ramo fa fede per il numero.
3. **I tetti binari a zero.** L'articolo 3 (margine = doppio
   dell'oscillazione) non significa nulla per un tetto nato a zero
   (`@ts-ignore`, chunk mancanti, pezzo non registrato): zero non ha margine.
4. **I tetti fuori dal file dei budget.** Le soglie di copertura stanno in
   `package.json` (95/90/85), l'egress e i warning hanno gate numerici propri:
   la forma `perché:` + riga `tetto:` lì non è pretendibile, e la regola non
   dice se valgano.
5. **I numeri di politica.** Freni, quote e lunghezze editoriali (60 caratteri
   al titolo) non fanno fallire build: la regola non li copre e non deve — ma
   non è scritto da nessuna parte nemmeno questa esclusione.
6. **La riassestatura sotto il misurato.** `as any`: misurato 107, tetto 110
   «il tetto segue il numero raggiunto» — l'articolo 1 impone di incassare la
   cura, ma non dice quanto margine si può TENERE quando il metro oscilla.

---

*Missura chiusa: 15 tetti censiti, la regola c'era già, i buchi veri sono sei —
elencati. Nessun tetto cambiato (divieto rispettato); le segnalazioni stanno
tutte qui dentro.*
