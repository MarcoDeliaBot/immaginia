# INDAGINE 195 — `node` muore nella raccolta rifiuti di V8

*30 agosto 2026 · worktree `claude/195-v8` da `origin/main` (`d05d800e`) · macchina
`marco-Inspiron-7700-AIO` (i5-1135G7, 8 CPU logiche, 14 GiB RAM senza ECC, swap 4 GiB su file).*

Questa è un'indagine con mitigazioni misurate, non una riparazione: il difetto
sta nei thread di raccolta rifiuti di V8 (`ScavengerCollector::JobTask::Run`,
`ConcurrentMarking::RunMajor`), nella pila non c'è una riga nostra, e i difetti
a monte restano senza fix. Qui ci sono i numeri, quello che i numeri dicono, e
quello che non dicono.

## 1 · I fatti misurati

### 1a · Tutti i crolli registrati

Fonti: `~/.local/state/immaginia/crolli.log` (orari in UTC, qui convertiti in
ora locale CEST = UTC+2), rapporti apport in `/var/crash`, `sar` da
`/var/log/sysstat/saNN` (campiona ogni 10 minuti; `-S` swap, `-r` RAM, `-q`
carico; il valore è il campione più vicino all'orario del crollo).

| # | Quando (locale) | Cosa è morto | Segnale | Swap usata | RAM disponibile | Carico (ldavg-1) | Fonte del crollo |
|---|---|---|---|---|---|---|---|
| 1 | 17/8 20:43 | `next build` (GC V8) | SIGSEGV | **non ricostruibile** | non ricostruibile | non ricostruibile | voce 195 (/var/crash, ora sovrascritto) |
| 2 | 19/8 18:02 | `next build` (GC V8) | SIGSEGV | **non ricostruibile** | non ricostruibile | non ricostruibile | voce 195 (/var/crash, ora sovrascritto) |
| 3 | 26/8 09:34 | `tsc --noEmit` (dentro `next build`) | SIGSEGV (11) | **99,5 %** (4,17/4,19 GiB) | ~9,5 GiB | basso | `/var/crash/_usr_bin_node.1000.crash` + sar sa26 09:30 |
| 4 | 26/8 15:15 | `tests/selettore-tema.test.ts` | SIGSEGV | **99,96 %+** | ~10,3 GiB | 3,5–6,4 | crolli.log 13:15Z + sar sa26 15:10–15:20 |
| 5 | 26/8 15:17 | `tests/collaborazione-simultanea-rotte.test.ts` | SIGSEGV | **99,96 %+** | ~10,1 GiB | 3,5–6,4 | crolli.log 13:17Z + sar |
| 6 | 26/8 15:18 | `tests/flux-space-106.test.ts` | SIGSEGV | **99,96 %+** | ~10,2 GiB | 3,5–6,4 | crolli.log 13:18Z + sar |
| 7 | 26/8 22:05 | `tests/planner-server-export.test.ts` | SIGSEGV | **99,99 %** | ~9,7 GiB | 1,9–2,5 | crolli.log 20:05Z + sar |
| 8 | 30/8 00:32 | `tests/planner-theme-conflict-service.test.ts` + `planner-theme-contratto-copy.test.ts` | SIGSEGV ×2 | **99,99 %** | ~10,0 GiB | <1 | crolli.log 29/8 22:32Z + sar sa29/sa30 |
| 9 | 30/8 00:35 | `tests/selettore-tema.test.ts` | SIGSEGV | **99,99 %** | ~10,0 GiB | <1 | crolli.log 29/8 22:35Z + sar |
| 10 | 30/8 01:25 | `tests/planner-server-export.test.ts` | SIGSEGV | **99,97 %** | ~10,2 GiB | <1 | crolli.log 29/8 23:25Z + sar |
| 11 | 30/8 09:20 | `tests/planner.test.ts` | SIGSEGV (11) | **99,96 %** | ~8,7 GiB | 1,3 | crolli.log 07:20Z + `/var/crash/_usr_bin_node.1001.crash` + sar sa30 |

Note di lettura:
- I crolli 8–11 sono **successivi** ai dati del 26/8 citati nell'incarico: il
  fenomeno è continuato il 29 e il 30/8. La voce 195 conosceva solo i primi due.
- I crolli 1–2 non sono ricostruibili perché **sysstat tiene 7 giorni**
  (`HISTORY=7` in `/etc/sysstat/sysstat`): i file sa17–sa21 non esistono più.
  Anche i rapporti apport del 17 e 19/8 sono stati sovrascritti dai crolli
  successivi (apport tiene un file per eseguibile+uid).
- La RAM disponibile non è mai scesa sotto ~8,7 GiB e `oom_kill` resta a 0:
  **non è un problema di RAM esaurita.**
- Il carico CPU è sempre modesto (massimo 6,4 su 8 CPU; i crolli notturni del
  30/8 sono avvenuti a macchina quasi ferma): **il correlato non è la CPU.**

### 1b · La storia della swap (fonte: `sar -S`, media giornaliera)

| Giorno | Swap usata (media) |
|---|---|
| 22/8 | 9,4 % |
| 23/8 | 63,1 % (supera il 50 % alle 10:50, il 94 % alle 19:50) |
| 24/8 | 95,8 % |
| 25/8 | 98,4 % |
| 26/8 | 99,8 % |
| 27/8 | 99,9 % |
| 28/8 | 99,6 % |
| 29/8 | 99,98 % |
| 30/8 | 99,97 % (e **0 kB liberi** misurati alle ~18:55) |

La swap si è riempita fra il 23 e il 24/8 e **non si è più svuotata**: è satura
giorno e notte da sei giorni. I processi vivi oggi ne tengono solo ~2,2 GiB su
4 (somma di `VmSwap` in `/proc/*/status`; i maggiori: snap-store 280 MiB, un
node 259 MiB, due Obsidian ~240 MiB, java 111 MiB, vari chrome): il resto è
shmem/tmpfs e pagine orfane che solo un riavvio o uno `swapoff` può liberare.

### 1c · Quanto chiede davvero il build (misurato oggi nel worktree, swap satura)

Fonte: `/usr/bin/time -v`, corse del 30/8 sera con **SwapFree = 0 kB** alla partenza.

| Corsa | Esito | Durata | Picco RSS |
|---|---|---|---|
| `next build` completo | **VERDE** | 2:03 min | 3,08 GiB |
| `tsc --noEmit` da solo (senza cache incrementale) | VERDE | 0:40,6 | 2,09 GiB |
| `tsc --noEmit` con `--single-threaded-gc` (senza cache) | VERDE | 0:49,3 (**+21 %**) | 2,09 GiB |
| suite `test:unit` completa (384 file, concorrenza 4, 5229 prove) | VERDE | 0:55 | 0,72 GiB (processo più grosso) |

Avvertenza di misura: la prima coppia di corse tsc dava 40,6 s contro 7,4 s —
apparentemente un miracolo del flag. Era la cache incrementale di tsc
(`incremental: true` scrive `tsconfig.tsbuildinfo` anche con `--noEmit`): la
tabella riporta la rimisura con la cache cancellata prima di ogni corsa.

Il build chiede ~3 GiB di picco con 9 GiB di RAM disponibili: **la memoria non
manca**. E tutte e cinque le corse pesanti di stasera — build, tre tsc, suite
completa — sono passate verdi con la swap completamente satura: il crollo non è
deterministico nemmeno nella condizione sospetta (era già noto: 24 corse verdi
il 20/8).

## 2 · La correlazione con la swap: c'è, ed è misurata — ma è correlazione

**Tutti i 9 crolli ricostruibili (26–30/8) sono avvenuti con la swap ≥99,5 %.**
Nessun crollo registrato risale a prima della saturazione (23–24/8), con due
avvertenze oneste:

1. i crolli del 17 e 19/8 **precedono** i dati sar disponibili: non sappiamo in
   che stato fosse la swap, e la voce 195 non lo registrò. Se fosse stata
   scarica, la swap non sarebbe la spiegazione di *tutti* i crolli;
2. dal 24/8 la swap è **sempre** satura, quindi «i crolli avvengono a swap
   satura» è vero anche per puro caso: manca il gruppo di controllo. Le 24
   corse verdi del 20/8 (voce 195) sono l'unico contrasto disponibile — e i
   dati del 22/8 (swap al 9 %) rendono plausibile che in quei giorni la swap
   fosse scarica, ma **non è provato**: sa20 non esiste più.

Quello che si può dire con onestà: *da quando la swap è satura, la macchina
crolla quasi ogni giorno di lavoro (26, 29, 30/8); prima della saturazione, 24
corse di fila non riprodussero nulla.* È un indizio forte, non una prova. Il
meccanismo plausibile: con la swap piena il kernel non può più scaricare pagine
anonime, la pressione di reclaim cresce (majflt e pgscank visibili in `sar -B`
nelle finestre dei crolli) e i thread GC di V8 — che già corrono su strutture
condivise — lavorano in condizioni di latenza anomala dove una corsa latente
diventa più probabile. Ma resta un'ipotesi: il difetto vero è a monte.

**Cosa è stato messo in piedi per misurarla d'ora in poi** (applicato in questo
ramo, provato):
- ogni riga `CROLLO` di `crolli.log` ora porta la fotografia della memoria
  (`RAM disponibile X su Y, swap libera Z su W`, da `/proc/meminfo`) — stessa
  foto e stesse parole che `check-build-warnings.mjs` usa dal 26/8 per i crolli
  del build. Prova: `tests/guardia-crolli.test.ts` esteso, 3/3 verdi;
- per il minuto preciso resta `sar`, che già campiona ogni 10 minuti — ma vedi
  la decisione su `HISTORY` al §5.

## 3 · Le mitigazioni, misurate

| Mitigazione | Verdetto | Costo | Prova |
|---|---|---|---|
| Foto memoria nelle righe di crolli.log | **applicata** | nullo (una lettura di /proc/meminfo a crollo) | guardia-crolli 3/3 verdi; righe con `macchina: …` |
| Ritentativo del build (b761a309, voce 231) | **già in opera, confermato** | un giro di build in più solo dopo SIGSEGV | codice letto: rifà UN giro e dichiara; il 26/8 il secondo giro è passato; test `crollo-build.test.ts` esistente |
| Ritentativo della suite (voce 194) | **già in opera, confermato** | ripete solo i file uccisi, una volta | 4 ripetizioni VERDI su 4 nei dati 26–30/8 (crolli.log): una volta è sempre bastata |
| `--max-old-space-size` sui passi pesanti | **sconsigliata** | limiterebbe il mucchio V8 | picco misurato 3,08 GiB con 9+ GiB di RAM libera: la RAM non è il problema; un tetto aggiungerebbe solo pressione GC |
| `--single-threaded-gc` (toglie proprio i thread che crollano) | **possibile ma limitata** | **+21 % di tempo** (tsc: 40,6→49,3 s), picco RSS invariato; **non ammesso in NODE_OPTIONS** (misurato: `node: --single-threaded-gc is not allowed in NODE_OPTIONS`), quindi non raggiunge i worker che next lancia da sé — copre solo i processi lanciati direttamente | misura §1c |
| `--max-semi-space-size` in NODE_OPTIONS | **proponibile, non provata** | ammesso in NODE_OPTIONS (misurato); effetto sul rischio di crollo ignoto | nessuna: servirebbe il protocollo A/B qui sotto |
| Ridurre la concorrenza della suite a swap satura | **proposta, non applicata** | suite più lenta (~2×) nei giorni di saturazione | `IMMAGINIA_PROVE_CONCORRENZA` esiste già: si può fare a mano da subito; automatizzarla senza prova del beneficio sarebbe un cambio invasivo |
| Salire a node 22.23.2 | **non mirata** | aggiornamento di sistema | changelog 22.23.0→22.23.2 letto: fix di sicurezza, **nessun fix V8/GC** dopo la 22.22.3 |

**Come si misura se una mitigazione serve, ora che il registro ha i numeri:**
il crollo capita ~1 volta per giornata di lavoro intenso. Ogni riga di
crolli.log porta già concorrenza e (da oggi) stato della memoria. Il protocollo
è: si cambia UNA variabile (es. concorrenza 2, o semi-space), si lavora una
settimana, si contano le righe CROLLO per giornata-con-corse a parità di stato
swap. Con frequenze così basse serve almeno una settimana per direzione: tutto
ciò che promette risultati più in fretta è rumore.

## 4 · Cosa resta ignoto, senza addolcirlo

- **La causa prima.** La correlazione con la swap è forte ma non provata come
  causa: manca il controllo (swap scarica + stesso carico), e i crolli del
  17–19/8 restano senza dati di contorno. Non si può escludere il difetto
  latente di V8 che colpisce indipendentemente, né — su RAM senza ECC — il bit
  ribaltato silenzioso, che per definizione non lascia traccia.
- **Perché la swap si è riempita il 23–24/8** non è ricostruibile con certezza
  dai dati rimasti; e ~1,8 GiB dell'occupazione attuale non appartengono a
  nessun processo vivo.
- **Se la ripetizione basterà sempre.** Finora 4 su 4 (suite) e 1 su 1 (build)
  al primo ritentativo. Con due crolli nella stessa corsa (30/8 00:32) il
  margine si assottiglia: se un giorno crollasse anche la ripetizione, la
  pubblicazione resta rossa — ed è giusto così.
- **Se il fenomeno sopravvive a swap scarica.** È la controprova che manca: si
  saprà solo dopo un riavvio/svuotamento, dai numeri che ora il registro scrive.

## 5 · Cosa deve decidere Marco

1. **Svuotare la swap** (riavvio, o `swapoff && swapon` — richiede root e ~4
   GiB di RAM libera momentanea: oggi ci sono). È l'esperimento più
   informativo: se i crolli spariscono a swap scarica, la correlazione diventa
   quasi-prova. Nessun comando è stato eseguito: modifica di macchina.
2. **Allargare la swap** (es. 8 GiB di swapfile) e/o abbassare `vm.swappiness`
   (oggi 60): riduce la probabilità di ri-saturazione. Modifica di macchina.
3. **`HISTORY` di sysstat da 7 a 28+ giorni** in `/etc/sysstat/sysstat`: costa
   pochi MiB e avrebbe salvato i dati del 17–19/8. Modifica di macchina.
4. **Versione di node**: 22.23.2 porta solo sicurezza (comunque consigliabile,
   ma non per questo difetto). L'alternativa vera è la linea 24.x con V8 più
   nuovo — beneficio possibile ma non documentato, rischio di regressioni
   sotto la pubblicazione. Decisione sua, qui non si è toccato nulla.
5. **Se adottare** la riduzione di concorrenza a swap satura e/o
   `--max-semi-space-size`, col protocollo A/B del §3.

---
*Fonti primarie: `~/.local/state/immaginia/crolli.log` · `/var/crash/_usr_bin_node.{1000,1001}.crash` ·
`sar -S/-r/-q/-B -f /var/log/sysstat/sa{22..30}` · `/usr/bin/time -v` su corse del 30/8 nel worktree ·
`node --v8-options` e prove dirette di `NODE_OPTIONS` su node v22.22.3 ·
changelog ufficiale nodejs (CHANGELOG_V22.md) e issue #37553/#37106 (chiuse senza fix identificato, era v14).*
