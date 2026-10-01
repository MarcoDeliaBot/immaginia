# MISURA 494 — I RAMI FERMI: cosa è già in main, cosa si fonde, cosa si chiude (tranche 0)

**Base della misura: `origin/main` = `706b8af0`** (il punto da cui è partito il ramo
`gemello2/494-rami-fermi`). Misura fatta il 30/9/2026–1/10/2026 sul box Linux
(`gemello2-461`, Node v22.22.3) e sul worktree locale alla base.

**Metodo.** Per ogni ramo: `git merge-base origin/main <ramo>` per la base vera,
`git log` e `git diff --stat <base>..<ramo>` per i commit, poi **ogni cambio
riletto sul main di oggi** con `file:riga` — non bastano `git cherry` né i nomi
dei file: le cure vivono in main «in una forma evoluta» (il giro 460 le ha
rifuse con altri nomi e altre sedi), quindi ogni voce è stata cercata per
concetto. Gli stati: **già in main** (col `file:riga` che lo contiene),
**manca ancora**, **superato** (e da cosa).

---

## SINTESI

| Ramo | Commit | Base | Indietro | Verdetto |
| --- | --- | --- | --- | --- |
| `claude/272-indurimento` | 10 | `d05d800e` | 1338 | **CHIUDERE** |
| `gemello1/440-segnalazioni-cancellazione` | 1 | `05f15361` | 43 | **CHIUDERE** |
| `gemello1/441-freno-versioni-utente` | 1 | `05f15361` | 43 | **CHIUDERE** |
| `gemello1/470-progetto-di-utente` | 1 | `05f15361` | 43 | **CHIUDERE** |
| `gemello1/blocco3-crea-componente-pezzi` | 1 | `05f15361` | 43 | **CHIUDERE** |
| `gemello1/blocco4-quota-traduzione-immagine` | 1 | `05f15361` | 43 | **CHIUDERE** |
| `claude/verifica-149` | 1 | `f76ee005` | 202 | **CHIUDERE** |
| `claude/verifica-155` | 1 | `f76ee005` | 202 | **CHIUDERE** |

**Otto rami, otto CHIUDERE.** Nessun «FONDERE COSÌ» (nessun ramo è solo
documenti con `merge-tree` pulito: o contengono codice già superato dalla
forma evoluta di main, o toccano i file del registro, che su main sono andati
per loro strada). Nessun «DA RIFARE»: **nessun lavoro del ramo è perso** —
ogni pezzo di sostanza è elencato qui sotto col `file:riga` di main che lo
contiene. Restano due segnali per il registro (a fine documento).

---

## 1. `claude/272-indurimento` — CHIUDERE

10 commit del 30/8, base `d05d800e`, **1338 commit indietro**, ±1.228/−221 su
28 file. **Conflitto di numero**: la 272 VERA (indurimento sicurezza) è CHIUSA
e fusa in main (ROADMAP:897, «CONSEGNATA dalla gemella (31/8 …) fusa da ZCode
il 30/8»), e la ROADMAP:26 segna questo ramo «**NON FONDERE (ZCode)**» proprio
perché porta altro lavoro etichettato 272. Il lavoro vale — ed è già quasi
tutto dentro, in forma evoluta:

| Cambio (commit) | Stato | Prova su main `706b8af0` |
| --- | --- | --- |
| Nono split di `use-editor`: «lo stato della griglia scende col suo concetto» (`5601cc0a`, `c469e232`, `fc5fcc63`) | **già in main, in forma propria — e main è andato oltre** | Il hook non sta più in `components/`: è migrato in `src/features/editor/hooks/use-editor.ts` (2.066 righe) e lo stato della griglia È SCESO nel motore: `hooks/use-editor.ts:401-404` — «scesi in `grid-guides.ts`, accanto al motore che governano» — con `creaGridGuides(canvas, grigliaRef.current, save, fireCanvasEvent)`; `utils/grid-guides.ts` porta i ref di stato (importa `MutableRefObject`). Main ha divorziato dal file che il ramo patchava: una rebase sarebbe partita da un file che non esiste più. |
| Budget di `social`: «le segnalazioni escono, il budget scende» (`a96172f5`) | **già in main, in forma evoluta** | `src/lib/server/social-segnalazioni.ts` esiste ed è cresciuta oltre le 79 righe del ramo; `scripts/check-quality-budgets.mjs:635-636` lo dice («… sono uscite in `lib/server/social-segnalazioni.ts`, la rotta ha tenuto accesso, freno e …») e la dimensione API `social.ts` resta contata a `check-quality-budgets.mjs:654-655`. |
| M1: `POST /publish` ha il freno (`d43fd039`) | **già in main** | `src/app/api/[[...route]]/social.ts:300` — `await socialMutationLimit("publish", id)` (il freno governa tutte le mutazioni social, fuso colla 272 vera). |
| M2: `hostRispettabile` chiude 172.16/12 e `[::ffff:`, redirect validati prima (`3ee919f9`) | **già in main** | `src/app/api/[[...route]]/musica-libera.ts:67` — `export const hostRispettabile = (u: URL)`, redirect `"manual"` validati salto per salto PRIMA della richiesta (`musica-libera.ts:98` e `:274`), 16 sonde in `tests/musica-libera-ssrf.test.ts` (esistente su main, più ampia del ramo). |
| M3: il ritiro butta le cache d'anteprima (`440eff84`) | **già in main** | `src/lib/server/ritiro-pubblicazione.ts` e `src/lib/server/anteprima-design-cache.ts` esistono; la prova è `tests/ritiro-cache-272.test.ts`. |
| Il cancello insegue la firma vera di `riparaMiniatureSeed` (`83fb6424`) | **già in main** | `scripts/check-resilience.mjs:128` — `for (const call of ["seminaBuiltins", "riparaMiniatureSeed"])`. |
| Le due prove orfane (264/258) nelle suite giuste (`68c49168`) + righe a `demo-inventario-sink` e `demo-vetrine-pubbliche` | **superato** | Le stesse prove esistono su main (`tests/demo-inventario-sink.test.ts`, `tests/demo-vetrine-pubbliche.test.ts`) nelle suite di main; le ±36 righe del ramo sono l'evoluzione locale di quel giorno. |
| `musica-libera`: lib (+104), rotta (+47), prova (+126) | **già in main, in forma evoluta** | `src/features/musica/musica-libera.ts` (con le guardie SSRF di M2 dentro), rotta `musica-libera.ts`, `tests/musica-libera.test.ts` + `musica-libera-ssrf.test.ts`. |
| Registro: `ROADMAP.md` ±72, `DOVE-SIAMO.md` ±43, `STATO.html` ±4, `check-roadmap-consistency.mjs` ±7, `package.json` ±10, `contenuti.ts` ±4, `lavori-testi.json` +4, `lavori-pubblici.generato.ts` +1, `types.ts` ±10 | **superato** | Sono i file del registro e del rito, che su main hanno fatto le proprie chiusure: la 272 VERA è barrata a `ROADMAP.md:897` con la sua ricevuta, e la `ROADMAP.md:26` vieta la fusione del ramo proprio perché i suoi edit di registro sovrapporrebbero chiusure già fatte. `package.json` è divieto permanente. I tipi di griglia sono andati con lo split di main. |

**Verdetto: CHIUDERE.** Il ramo è il gemello di numero della 272 fusa: ogni
pezzo di sostanza (nono split, budget social, M1, M2, M3, musica, resilienza)
ha il suo `file:riga` su main; i suoi edit di registro confliggerebbero con
quelli già fatti. ZCode può cancellarlo dopo aver letto questo documento.

---

## 2. `gemello1/440-segnalazioni-cancellazione` — CHIUDERE

1 commit (`91860adf`), base `05f15361`, 43 indietro, +142/−3 su 2 file
(`social.ts`, `tests/cancellazione-commento-440.mock-test.ts`).

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| Chi cancella un commento non suo non svuota più le sue segnalazioni: prima `DELETE` con `RETURNING`, zero righe → `not-found` PRIMA di toccare `comment_report` | **già in main, in forma evoluta** | `src/lib/server/social-segnalazioni.ts:106-119` — `cancellaCommentoESueSegnalazioni(userId, commentId)`: `DELETE FROM "design_comment" WHERE "id" = … AND "userId" = … RETURNING "id"`, zero righe → `"not-found"` (riga 117) PRIMA della `DELETE FROM "comment_report"` (riga 118); la rotta la chiama a `src/app/api/[[...route]]/social.ts:906`. |
| La prova (idioma 262, PGlite) | **già in main, rinata** | `tests/cancellazione-commento-460.mock-test.ts` — la stessa prova col numero del giro che l'ha fusa. |

**Verdetto: CHIUDERE.**

## 3. `gemello1/441-freno-versioni-utente` — CHIUDERE

1 commit (`f91797b7`), stessa base, +80/−1 su 2 file (`projects.ts`,
`tests/freno-tilde-441.test.ts`).

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| La barra tolta: il freno delle versioni torna per utente | **già in main** | `src/app/api/[[...route]]/projects.ts:848` — `` `versioni:${auth.token.id}` `` — la chiave interpaola, senza la barra che rendeva il dollaro testo fisso. |
| La guardia sui dollari-graffa con barre dispari | **già in main, rinata** | `tests/freno-barre-460.test.ts` — la stessa guardia col numero del giro. |

**Verdetto: CHIUDERE.**

## 4. `gemello1/470-progetto-di-utente` — CHIUDERE

1 commit (`e1963757`), stessa base, +245 su 3 file (`boards.ts`,
`src/lib/server/boards.ts`, `tests/progetto-scheda-470.mock-test.ts`).

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| `progettoDi(userId, projectId)`: niente nome e miniature altrui nelle bacheche | **già in main** | `src/lib/server/boards.ts:207` — `export const progettoDi = async (…)`; chiamata da ENTRAMBE le rotte: `src/app/api/[[...route]]/boards.ts:252` (POST carte) e `:358` (PATCH corpo). |
| La prova (6 casi, idioma 262) | **già in main, rinata** | `tests/progetto-scheda-460.mock-test.ts`. |

**Verdetto: CHIUDERE.**

## 5. `gemello1/blocco3-crea-componente-pezzi` — CHIUDERE

1 commit (`9f0eaad5`), stessa base, +169/−4 su 8 file.

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| `selezioneAPezzi` accetta ENTRAMBE le forme (elenco nudo di `getSelectionJson` e `{objects:[…]}` storico), `JSON.parse` soccorso su `"[]"`, esportata per essere provata | **già in main** | `src/features/editor/components/pannello-componenti-tela.tsx:84-96` — `export const selezioneAPezzi` con `Array.isArray(parsed) ? parsed : (parsed.objects ?? [])` — esattamente la doppia forma del ramo. |
| La prova (4/4, col controllo positivo «il difetto era reale») | **già in main, rinata** | `tests/crea-componente-pezzi-460.test.ts`. |

**Verdetto: CHIUDERE.** (Il collaudo dal vivo del ramo — screenshot
`docs/prove/460/` — descrive il gesto che su main funziona con questa cura.)

## 6. `gemello1/blocco4-quota-traduzione-immagine` — CHIUDERE

1 commit (`57190168`), stessa base, +113/−1 su 2 file.

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| La traduzione immagini CONSUMA quota: una operazione «traduzione-immagine» dopo la riuscita, mai prima, mai fuori quota | **già in main** | `src/app/api/[[...route]]/traduzione-immagine.ts:76` — `const segna = dipendenze.segna ?? segnaOperazione` (importato da `./ai`, riga 7), con il commento a `:65-66` («… per richiesta riuscita, mai su servizio assente») e il freno `raffica(c, "traduzione-immagine", 20)` a `:86`. |
| La prova (4/4, idioma del freno 286) | **già in main, rinata** | `tests/traduzione-quota-segna-460.test.ts`. |

**Verdetto: CHIUDERE.**

---

## 7. `claude/verifica-149` — CHIUDERE

1 commit (`12615d6c`, 15/9), base `f76ee005`, 202 indietro, +177/−186 su 4
file (`ROADMAP.md`, `STATO.html`, `DOVE-SIAMO.md`,
`check-roadmap-consistency.mjs`).

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| La chiusura scritta nel registro (riga di dettaglio fuori tabella, coda barrata ✅, posti rinumerati, `CODA_CANONICA`→`CHIUSE` in `check-roadmap-consistency.mjs`, DOVE-SIAMO rigenerato) | **superato — e la decisione resta al registro** | I 4 file sono il registro che il Cervello scrive dopo la fusione; su main hanno fatto la loro strada e la voce 149 sta in coda con la forma di main (`ROADMAP.md:822` — «**60** \| **149** — Style/Remix *(recuperata e riconciliata il 16/8)*»; `scripts/check-roadmap-consistency.mjs:4842` — `{ voce: 149, …, stato: "Style/Remix" }`). Gli edit del ramo sovrapporrebbero una chiusura a un registro che nel frattempo ha rigenerato quelle tabelle. |
| La SOSTANZA che il ramo aveva misurato come «dentro per intero» | **già in main, confermata oggi** | `src/features/editor/utils/stile-remix.ts`, `src/features/editor/components/dialogo-stile-pubblico.tsx`, la voce di menu con `testId="navbar-menu-stile-remix"` a `src/features/editor/components/navbar.tsx:1232`. La misura del ramo resta valida: la voce 149 è dentro, e il registro di main non l'ha ancora barrata. |

**Verdetto: CHIUDERE.** Il ramo non contiene codice: solo chiusure di registro
ormai in conflitto col registro vivo. La chiusura della voce 149 (che la
sostanza giustificherebbe) è un gesto del registro, non di questo ramo.

## 8. `claude/verifica-155` — CHIUDERE

1 commit (`e092e63c`, 15/9), stessa base, +7/−7 su 3 file (`ROADMAP.md`,
`STATO.html`, `DOVE-SIAMO.md`).

| Cambio | Stato | Prova su main |
| --- | --- | --- |
| La diagnosi del residuo: «Crea = 0 pezzi» — `getSelectionJson` torna un elenco nudo e `selezioneAPezzi` leggeva `parsed.objects` | **superato** | Il residuo è SISTEMATO su main dalla cura del blocco 3 (fusa col giro 460): `selezioneAPezzi` a `src/features/editor/components/pannello-componenti-tela.tsx:84-96` accetta l'elenco nudo, con la prova `tests/crea-componente-pezzi-460.test.ts`. La diagnosi ha fatto il suo lavoro. |
| La chiusura parziale scritta nel registro (155 in 🟡 col residuo preciso) | **superato** | Stesso motivo del 149: i tre file di registro su main sono andati per loro strada (`ROADMAP.md:828` tiene la 155 in coda); la riga 🟡 del ramo descriveva un residuo che main non ha più. |

**Verdetto: CHIUDERE.** La diagnosi è stata il compito, e il compito è
compito fatto: il difetto che segnalava non esiste più su main.

---

## SEGNALI PER IL REGISTRO (non è compito di questa lettera scriverli)

1. **`ROADMAP.md:822` e `:828`**: le voci **149** (Style/Remix) e **155**
   (strumenti strutturali) stanno in coda su main, ma la SOSTANZA di entrambe
   è dentro e verificata oggi (file:riga nelle sezioni 7 e 8), e il residuo
   della 155 è sistemato. La chiusura in registro spetta al Cervello al
   prossimo giro registro.
2. **`ROADMAP.md:26`**: la riga «NON FONDERE» del ramo `272-indurimento` può
   partire al momento della cancellazione del ramo (gesto di ZCode, non di
   questa lettera): questa misura è la prova in mano che il ramo non contiene
   più niente di unico.

## COSA NON HA FATTO QUESTA LETTERA

- **Nessun ramo cancellato, nessuna fusione, nessun rebase**: il divieto
  specifico — la cancellazione è di ZCode dopo aver letto questo documento.
- **Nessuna riga di codice toccata**: il territorio è il solo
  `docs/MISURA-494-rami-fermi.md` (questo file). I numeri del cancello non
  possono essere cambiati da un documento.
