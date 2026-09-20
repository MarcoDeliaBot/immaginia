# MISURA 417 — LA PROVA SENZA BROWSER DELLA VOCE 335: TROVATA, E NON DA REINTEGRARE
*Tranche 0 (lettera 417, 16/9). Solo lettura e relazione. Ramo `gemello2/417-ritrovare-prova-senza-browser`, main `2deb813c`. Nessun merge, nessun cherry-pick.*

---

## ESITO IN UNA RIGA

**La prova esiste, è GIÀ FUSA in main dal 10/9 (commit `b1fa2d89`, file
`tests/vettoriale-335.test.ts`, 108 righe), gira 5/5 su main di oggi
(`2deb813c`) ed è rimasta identica fra il main della lettera (`2bc24567`) e
quello di oggi. Il registro che dice «resta solo da reintegrare» invecchiava:
il reperimento è avvenuto il 10/9 con la fusione della prova pilota.**

---

## 1. LA RICERCA — ogni comando lanciato, col suo esito

**1.1 `git ls-remote --heads origin | grep -iE "gemello|visual|snapshot|screenshot|335"`**
→ exit 0. 328 rami totali su origin. Nessun ramo nominato per la prova:
l'unico col nome sospetto è `gemello2/299-snapshot-guariti` (voce 299,
snapshot dell'editor — diversa). 81 rami contengono «gemello» nel nome; nessuno
riguarda la 335. ⚠️ Il rischio avvertito dalla lettera si è confermato in
chiusura: `git branch -r` locale dava elenchi parziali — **la lista vuota non
era prova di assenza**, infatti il ramo originale è stato trovato solo con
`ls-remote`.

**1.2 `git fetch origin +refs/heads/claude/331-registro-generazioni:refs/remotes/origin/claude/331-registro-generazioni`**
→ ok. Il ramo originale della 335 **esiste ancora su origin**:
`claude/331-registro-generazioni` a `86bf8b29` (avanzato dopo la prova: porta
la LETTERA 338, «Leggi ad alta voce», consegnata a parte).

**1.3 `git log --all --oneline --grep="senza browser" -i`**
→ exit 0, due commit decisivi:
- `a2845f55` — «LETTERA 335: le guardie della rotta vettoriale verificate SENZA
  browser» — il commit della prova, sul ramo `claude/331-registro-generazioni`;
- `b1fa2d89` — «La prova pilota della LETTERA 335 (Gemello 1, ramo
  claude/331-registro-generazioni a2845f55a): i cinque cancelli della rotta
  vettoriale girano senza browser… **presa solo la prova nuova, 5/5 sul main
  corrente**. PR #45 da chiudere» — la fusione in main, 10/9.

**1.4 `git reflog --date=short | grep -iE "335|vettoriale|senza browser"`**
→ exit 0, nessun riferimento alla 335 nel reflog del Cantiere (le voci trovate
riguardano il lotto 166/170/174 e l'ordine coda di Marco del 30/8).

**1.5 `git fsck --lost-found`** → exit 0. Sei commit penzolanti, ispezionati
uno per uno: «blocco 1: la sorgente canonica di prezzi, piani e quote», due WIP
stash (`263-en-ts-in-pezzi`, `194-migratore-t2`), «una cifra vera senza
padrone…», «preparare il Pro con le vendite spente», WIP `gemella/lavoro`
(topbar Canva). **Nessuno riguarda la 335.**

## 2. IL LAVORO TROVATO — nome, sha, stat, file, pulizia

- **Ramo**: `claude/331-registro-generazioni` (origin, testa attuale `86bf8b29`
  — porta anche la 338, consegnata a parte). Il commit della prova è
  `a2845f55`.
- **La prova è GIÀ in main**: fusa come `b1fa2d89` il 10/9 — *«presa solo la
  prova nuova, 5/5 sul main corrente»*; il messaggio di fusione spiegava che
  fondere il ramo intero avrebbe cancellato la migrazione canonica di quel
  giorno.
- **`git diff --stat a2845f55 2bc24567 -- tests/vettoriale-335.test.ts`** →
  vuoto: il file esiste già nel main della lettera, identico.
- **`git diff 2bc24567 2deb813c -- tests/vettoriale-335.test.ts`** → vuoto:
  **invariato fra il main della lettera e il main di oggi.**
- **File**: uno solo, `tests/vettoriale-335.test.ts` (108 righe).
- **Si applica pulito?** Non serve applicare nulla: è dentro `2deb813c`. E
  **gira**: `node --import tsx --test tests/vettoriale-335.test.ts` →
  **5/5 pass** su main di oggi (i cinque cancelli: Pro 403, tetto 429, percorso
  felice 200 con consumo segnato, fal muto 502 senza consumo, prompt corto 400).

## 3. COSA SIGNIFICA — la risposta alle due ipotesi della lettera

La lettera dava due possibilità: «o sta su un ramo non fuso, o non esiste». La
misura trova una **terza via, quella buona**: *stava su un ramo non fuso ed è
stata reintegrata il 10/9* — il registro la dava per fatta perché lo era, e la
ricerca sulla copia di lavoro di oggi (che non la vede negli elenchi
`e2e/`/`tests/` per nome) ingannava perché il file si chiama
`vettoriale-335.test.ts` e parla di «guardie», non di «gemello/visual/
screenshot».

## 4. IL LAVORO MINIMO PER RIFARLO DA ZERO — non necessario

Non serve. Se un giorno il file sparisse, il suo contenuto è ricostruibile dal
messaggio di `b1fa2d89` (i cinque cancelli elencati) e dal rito delle
dipendenze iniettabili già usato da ricostruisci/outpaint (due modelli di prova
fratelli).

## 5. CONSIGLIO DI CHIUSURA

Chiudere la riga «reintegrare la prova» nel registro con la citazione di
`b1fa2d89`, e valutare l'archiviazione del ramo `claude/331-registro-generazioni`
(su origin porta la 338 già consegnata a parte) — decisione di Marco, il ramo
non è stato toccato da questa lettera.

---

*Tranche 0 — zero righe di prodotto, zero merge. Il ramo porta solo questo
documento.*
