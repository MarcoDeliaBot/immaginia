# LETTERA D'INCARICO 197 — la dieta di `use-editor.ts`: 2.168 righe contro un tetto di 2.154, e il decimo split (Gemello 1)

> Scritta dal cervello di cantiere il 5/9/2026 alle 16:00 su `origin/main` a
> `718c1788`. Il cancello `test:budgets` è **rosso su main dal 4/9** su questa
> riga, e `npm run check` lo include: il rito di pubblicazione non passa finché
> il file non scende. È un debito, non una funzione: per la regola di Marco va
> subito dopo la 196 e prima del tuo lotto 2. Ramo `claude/197-dieta-use-editor`
> da `origin/main`. Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano. **Il tetto non si alza** (regola 8, e la regola
> permanente di Marco del 4/9: ogni rialzo aspetta la voce 292).

## 1. Il fatto, misurato

| misura | valore | dove |
|---|---|---|
| righe di `src/features/editor/hooks/use-editor.ts` | **2.168** (343 di commento, 123 vuote, 55 `import`) | `wc -l` su main |
| tetto | **2.154** righe | `scripts/check-quality-budgets.mjs:583-588` |
| chi l'ha superato | `71f8aa2e` (voce 293, incarico 114, tranche 0, fuso il 4/9): **+20/−2** — `import { usePaywall }`, `import { applicaVincoliPro }`, `loadJson` con `opzioni?.daTemplatePro` e la chiamata ad `applicaVincoliPro`, il `puoAprire` di `usePaywall()` passato all'API, e otto righe di commento | `git show 71f8aa2e -- …/use-editor.ts` |
| prima | 2.150 (`e2780fae`, 3/9); il tetto era stato fissato a 2.154 il 30/8 (`35c35472`, nono split) col file a 2.153 | `git log` |

Il tetto è un **cricchetto**: la regola scritta nel cancello (righe 570-582) dice
che «il tetto scende con il file: la nona volta come le otto prime». Il 114 ha
aggiunto una cosa giusta (il Pro sui contenuti) nel posto sbagliato per la
dimensione, e nessuno ha rilanciato il cancello alla fusione. Non è colpa del
114: è il decimo split che tocca a te.

**La lezione del nono split, scritta nel cancello e da non ripetere**: la prima
stesura scendeva a 2.181 ma iniettava OTTO dipendenze in `creaGridGuides`, e le
chiavi di un oggetto di dipendenze non si minificano: **+227 B raw / +144 B
gzip** sul pacchetto dell'editor. La cura fu guardare COSA si iniettava: i
quattro ref non letti da nessuna riga di `use-editor.ts` sono scesi «col loro
concetto» in `StatoGriglia`. Quindi: **si estrae un concetto intero con una
superficie di dipendenze minima**, non si spostano righe.

## 2. Cosa estrarre (misurato sulla struttura del file)

Il blocco **«Raggruppa / separa + Blocca (#60)»**, righe **479-527**: `groupSelection`,
`ungroupSelection`, `toggleLock`. Sono ~48 righe che leggono solo `canvas`,
chiamano `save` e usano `isLocked` da `utils/lock.ts` (quello della 162: il
segno `!!o.locked` **non si tocca**). Dipendenze: due (`canvas`, `save`) — non
un oggetto di otto chiavi. Destinazione, secondo l'idioma dei nove split
precedenti: `src/features/editor/utils/editor-gruppi-blocco.ts` con una
fabbrica `creaGruppiEBlocco(canvas, save)` che restituisce le tre funzioni;
`use-editor.ts` le prende da lì e le passa all'API come oggi.

Aritmetica: 2.168 − ~48 + ~3 (import e chiamata) ≈ **2.123**, cioè 31 righe
sotto il tetto — margine per il prossimo 114. Se misuri che il blocco è più
corto e resti sopra 2.154, la seconda candidata è `switchPage` (righe 395-470,
~75 righe) — **ma** legge quattro ref (`pagesRef`, `activePageIdRef`,
`pageHistoryCacheRef`, la storia) ed è esattamente la trappola del nono split:
solo se il #60 non basta, e allora si porta il concetto «pagine» in un oggetto
solo, non quattro ref.

Fuori territorio: `lock.ts`, `grid-guides.ts`, `elementi-pro.ts` e il
cablaggio Pro del 114 (resta dov'è), le firme dell'API dell'editor (chi chiama
`groupSelection` dal pannello non deve accorgersi di nulla), ogni altra
riga del file, `package.json`, i registri.

## 3. Il tetto scende nello stesso commit

In `scripts/check-quality-budgets.mjs:586` il numero **scende al conteggio
nuovo** (regola 1 dei tetti: «scende da solo»), e il messaggio di commit porta
la riga nel formato del cancello (riga 470):

```
tetto: dimensione use-editor.ts 2.154 → <nuovo> — decimo split, #60 in editor-gruppi-blocco.ts (voce 292)
```

Con la coppia del pacchetto editor **misurata e dichiarata anche se ferma**
(regola 4 dei tetti, righe 481-484): «raw fermo perché …, gzip fermo perché …».
Un modulo in più costa qualche byte di involucro: lo misuri, e se il raw sale
lo dici nella riga, non lo nascondi. Se supera il tetto raw, la cura è
l'estrazione più asciutta, non il numero.

## 4. Le prove

1. **Unitaria sul modulo nuovo** `tests/editor-gruppi-blocco-197.test.ts`:
   con l'idioma di casa di Fabric in Node (`getContext` finto, come le prove
   che già montano oggetti Fabric — `tests/lucchetto-segno.test.ts` della 162
   è il modello) prova: due oggetti → `groupSelection` → un gruppo; il gruppo
   → `ungroupSelection` → due oggetti selezionati; `toggleLock` su tre oggetti
   con blocchi misti → tutti bloccati, poi tutti sbloccati; e **il segno del
   lucchetto**: `isLocked` legge `!!o.locked`, non il contrario (**controllo
   positivo**: rovescia il segno in una copia e la prova arrossisce, come la
   162 ha insegnato).
2. **Il cancello**: `npm run test:budgets` con la riga `use-editor.ts` verde
   e il numero nuovo; se la macchina non regge `build:tetto`, la parte dei
   pesi si dichiara e si misura la sola riga delle righe (il cancello le
   stampa una per una).
3. **Non regressione**: `tests/lucchetto-segno.test.ts`, le prove che scandiscono
   `use-editor.ts` (`tests/as-any-143.test.ts` conta gli `as any`: il tuo
   modulo nuovo ne porta **zero**), e le e2e che raggruppano e bloccano
   (`e2e/test-cornici-74.mjs` tocca il blocco; cerca «group» in `e2e/`).

## 5. Cancelli prima della consegna

```
npm run typecheck        # 0
npm run lint             # 0
npm run test:unit        # nessun «not ok»
npm run test:budgets     # la riga use-editor.ts VERDE; le altre righe rosse di main (raw editor +695 B, payload progetti) le nomini, non le tocchi: non sono tue
npm run build:tetto      # se la macchina regge; altrimenti lo dichiari
```

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.
Un worktree per incarico; il `node_modules` si aggancia al primo gesto.

## 6. La ricevuta

Un commit: le righe prima/dopo, la riga `tetto:` con la coppia raw/gzip, il
nome del modulo nuovo e le sue due dipendenze, l'esito delle prove col numero
(la nuova con il controllo positivo), i cancelli con l'uscita, e ciò che non
hai fatto. Se scopri che il #60 non basta e la seconda candidata costa byte
al pacchetto, **fermati e scrivilo**: l'arresto con la misura vale più di un
tetto alzato.
