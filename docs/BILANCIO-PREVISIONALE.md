# BILANCIO PREVISIONALE — VOCE 69
*Tranche 0 (lettera 440, 21/9). Zero codice. Ramo `gemello2/440-bilancio-previsionale`, main `09b20a3e`.*

---

## ⚠️ DUE FONTI IN CONTRADDIZIONE SULLE QUOTE CREDITI

La lettera 440 cita «le quote proposte il 16/9: **Free 40 / Pro 160 / Ultra 400
crediti**»; la decisione di Marco del 18/9 (commit `170cd3e6`, registrata in
CONTINUA) dice «quote **40 / 400 / 1200** in crediti». Sono due proposte
diverse, entrambe in main. **Come da regola della lettera: per le quote di oggi
uso il CODICE** (`listino.ts` aiMese 40/400/1200 **operazioni**, le quote in
crediti non esistono ancora nel codice) **e per i crediti proposti uso la
decisione più recente del 18/9 (40/400/1200 crediti)**; il pareggio con
40/160/400 è calcolato a parte dove la lettera lo chiede.

**Convenzione dichiarata**: i costi operativi nati in dollari (fal.ai) sono
trattati 1 $ ≈ 1 € come fa già `docs/COSTI-UTENTE-MENSILI.md`; il cambio reale
è un'ipotesi che qui non si fa.

---

## 1. IL NETTO PER PIANO

IVA 22% (mercato italiano, `listino.ts:56` «IVA inclusa» — fonte del tasso:
aliena al codice, è il regime italiano dichiarato nelle FAQ di
`prezzi/page.tsx:1070`). Commissione d'incasso: **IPOTESI** Stripe 1,5 % +
0,25 € (tariffa pubblica per carte europee; **nessuna fonte nel repo** — il
conto è mostrato con e senza).

| Piano | Prezzo IVA incl. (listino.ts:58-65) | Netto dopo IVA 22% | Netto dopo commissione (ipotesi 1,5 % + 0,25 €) | Netto SENZA commissione |
|---|---|---|---|---|
| Pro primi-500 (mensile) | 5,90 € | 4,84 € | **4,52 €** | 4,84 € |
| Pro primo anno (mensile) | 7,90 € | 6,48 € | **6,13 €** | 6,48 € |
| Pro rinnovo (mensile) | 8,90 € | 7,30 € | **6,94 €** | 7,30 € |
| Ultra (mensile) | 14,99 € | 12,29 € | **11,86 €** | 12,29 € |
| Ultra (annuale, al mese) | 149 €/anno = 12,42 € | 10,18 € | **9,83 €** | 10,18 € |

## 2. IL COSTO PER PIANO — tre righe

Fonti: `tetto.ts` COSTI_STIMATI_EURO (vettoriale 0,08 € il peggior
per-operazione), quote 40/400/1200 (`listino.ts`, aiMese), video Pro 20 × 0,225
$ / Ultra 100 × 0,225 $ (`COSTI-UTENTE-MENSILI.md` §4), realistico dalla beta
(`2deb813c`).

| Piano | Peggior caso OGGI (tutto vettoriale) | + video | Peggior caso coi CREDITI (40/400/1200 × 0,015 €, decisione 18/9) | Realistico (COSTI-UTENTE-MENSILI §5, uso misto + video) |
|---|---|---|---|---|
| Free | 40 × 0,08 = **3,20 €** | — | 40 × 0,015 = **0,60 €** (costo-zero illimitato ma costa zero) | ~0,55 € |
| Pro | 400 × 0,08 = **32,00 €** | +4,14 € (20 video) = **36,14 €** | 400 × 0,015 = **6,00 €** + video 4,14 € = **10,14 €** | ~5,52 € + video 4,14 € = **9,66 €** |
| Ultra | 1200 × 0,08 = **96,00 €** | +20,70 € (100 video) = **116,70 €** | 1200 × 0,015 = **18,00 €** + video 20,70 € = **38,70 €** | ~16,56 € + video 20,70 € = **37,26 €** |

*(Conversione $ → € usata solo per i video: 0,92 — IPOTESI. Senza conversione:
4,50 $ e 22,50 $ come nel documento di fonte.)*

## 3. IL MARGINE PER PIANO (netto con commissione − costo)

| Piano | Oggi peggior caso (con video) | Crediti peggior caso (con video) | Realistico (senza video) | Realistico (con video) |
|---|---|---|---|---|
| Free | net 0 − 3,20 = **−3,20 €** | net 0 − 0,60 = **−0,60 €** | net 0 − 0,55 = **−0,55 €** | net 0 − 0,55 = **−0,55 €** |
| Pro rinnovo | 6,94 − 36,14 = **−29,20 €** | 6,94 − 10,14 = **−3,20 €** | 6,94 − 5,52 = **+1,42 €** | 6,94 − 9,66 = **−2,72 €** |
| Ultra | 11,86 − 116,70 = **−104,84 €** | 11,86 − 38,70 = **−26,84 €** | 11,86 − 16,56 = **−4,70 €** | 11,86 − 37,26 = **−25,40 €** |

**In grassetto dove serve, qui a parole**: l'**Ultra è in perdita in OGNI
scenario, anche quello realistico senza video** (−4,70 €/mese); il **Pro è
positivo solo nello scenario realistico senza video** (+1,42 €); il Free è
sempre in perdita per costruzione (incassa zero). La valvola di prodotto da
100 €/mese (decisione 18/9) limita il danno totale, non quello per utente.

## 4. GLI SCENARIO A N UTENTI — mix dichiarato come IPOTESI

**Mix A (ipotesi)**: 80 % Free, 15 % Pro (rinnovo), 5 % Ultra.
**Mix B (ipotesi)**: 95 % Free, 4 % Pro, 1 % Ultra.
Costi variabili unitari: **realistico con video** (Free 0,55 / Pro 9,66 /
Ultra 37,26 €) e **peggior caso crediti+video** (0,60 / 10,14 / 38,70 €).
Costi fissi: Vercel ≈ 20 $ ≈ **18,40 €** (fonte: `docs/strategia/CANTIERE-
FORNITO-DA-MARCO.txt:287` — 14,42 $ di minuti di build su 20 $ di credito;
cambio 0,92 IPOTESI). Altri fissi (Neon, dominio): non documentati — v. §6.

### Mix A — 80/15/5

| N | Entrate (nette) | Uscite variabili (realistico) | Uscite fisse | Risultato (realistico) | Risultato (peggior crediti+video) |
|---|---|---|---|---|---|
| 100 | 15×6,94 + 5×11,86 = **163,50 €** | 80×0,55 + 15×9,66 + 5×37,26 = **375,20 €** | 18,40 € | **−230,10 €** | 80×0,60+15×10,14+5×38,70 = **458,70 €** −163,50 −18,40 = **−313,60 €** |
| 1.000 | **1.635,00 €** | **3.752,00 €** | 18,40 € | **−2.135,40 €** | **−3.153,40 €** |
| 10.000 | **16.350,00 €** | **37.520,00 €** | 18,40 € | **−21.188,40 €** | **−31.521,40 €** |

### Mix B — 95/4/1

| N | Entrate (nette) | Uscite variabili (realistico) | Uscite fisse | Risultato (realistico) | Risultato (peggior crediti+video) |
|---|---|---|---|---|---|
| 100 | 4×6,94 + 1×11,86 = **39,62 €** | 95×0,55 + 4×9,66 + 1×37,26 = **118,69 €** | 18,40 € | **−97,47 €** | 95×0,60+4×10,14+1×38,70 = **130,10 €** −39,62 −18,40 = **−71,88 €** |
| 1.000 | **396,20 €** | **1.186,90 €** | 18,40 € | **−809,10 €** | **−728,30 €** |
| 10.000 | **3.962,00 €** | **11.869,00 €** | 18,40 € | **−7.925,40 €** | **−7.943,80 €** |

**Lettura onesta**: con l'uso realistico **e i video accesi**, ogni mix è in
perdita a qualunque scala — il prezzo non copre l'utente che usa tutto. Il
freno video e la valvola di prodotto sono ciò che tiene il danno entro il
tetto di 100 €/mese deciso il 18/9.

## 5. IL PUNTO DI PAREGGIO

Costi fissi di oggi: **18,40 €/mese** (Vercel; ipotesi cambio 0,92).

- **Quote di oggi** (40/400/1200 operazioni, Pro realistico senza video,
  margine +1,42 €): **13 utenti Pro paganti** coprono i costi fissi
  (13 × 1,42 = 18,46 €).
- **Quote proposte il 16/9** (Free 40 / Pro 160 / Ultra 400 crediti, Pro
  peggior caso 2,40 €, margine 6,94 − 2,40 = 4,54 €): **5 utenti Pro** coprono
  i costi fissi (5 × 4,54 = 22,70 €).

## 6. COSA QUESTO DOCUMENTO NON SA

- **Tasso di conversione Free → Pro**: non esiste alcun dato (la beta non
  vende); i mix sono ipotesi dichiarate.
- **Abbandono (churn)**: nessuna storia di cancellazioni.
- **Costi legali/contabili/fiscali**: l'OSS e la soglia 10.000 € (MISURA-412
  §3) hanno adempimenti con costo ignoto; commercialista non consultato.
- **Il tempo di Marco**: la voce più costosa del prodotto non è in nessun
  listino.
- **Altri fissi** (Neon oltre il free tier, dominio, email): non documentati
  in main.
- **Il cambio $/€ reale**: usato 0,92 come ipotesi solo per i video.
- **Cosa pagherebbero gli Ultra reali**: l'unico utente Ultra della beta ha
  consumato 0,71 € ad agosto — il suo «realistico» di oggi non è il 37,26 € di
  chi usa anche i video.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento. Il criterio voce-69 (bilancio in docs/) diventa verde con questo
file.*
