# LETTERA D'INCARICO 198 — voce 186: la roadmap pubblica nelle 26 lingue che mancano, e l'avviso di bozza che si vede (Gemello 2)

> Scritta dal cervello di cantiere il 7/9/2026 su `origin/main` a `2cc6093b`.
> Continua la 326 (ramo `gemello2/326-traduzione-roadmap`, 459de83e) e la
> 326-BIS, che si è **fermata a ragione**: il criterio `criteri/voce-186.mjs`
> vuole almeno 34 lingue su 36 e il ramo ne ha 8, e quella lettera vietava di
> aggiungerne. Questa lo ordina. È l'ordine di Marco del 19/8: «la roadmap
> pubblica deve essere tradotta in tutte le lingue, parti dall'inglese».
> Ramo `gemello2/198-roadmap-26-lingue` **nato dal lavoro della 326-BIS**:
> il worktree `/home/immaginia/workspace/326-branch` è a f9c2fd16 (merge di
> main pulito + un'asserzione anti-fantocci nel test), mai spinto — parti da
> lì (spingilo come primo atto, così la ricevuta della 326-BIS esiste), poi
> ribasa su `origin/main`. Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano. **Zero servizi a pagamento**: le traduzioni
> le scrivi tu, come per i 36 dizionari dell'interfaccia.

## 1. Il fatto, misurato

| misura | valore | dove |
|---|---|---|
| lingue della landing | **36** (`src/lib/landing-locales.ts`, codici `xx_yy`) | il criterio le conta con `^\s{2}([a-z]{2})_[a-z]{2}:` |
| lingue della roadmap su main | **2**: `CONTENUTI = { en, it }` | `src/app/(marketing)/roadmap/contenuti.ts:274` |
| lingue sul ramo 326 | **8**: en, it + es, fr, de, pt, ru, zh come **bozze** — blocchi con intestazione `⚠️ BOZZA NON VERIFICATA` e registro `BOZZE_NON_VERIFICATE: ["es","fr","de","pt","ru","zh"]` | `contenuti.ts` del ramo, righe 274-887 |
| il meccanismo | `scripts/traduci-roadmap.mjs` (178 righe, solo sul ramo): `estrai <xx>` scrive `roadmap-bozze/xx.json` con tutte le stringhe della base `en`; `applica <xx> <json>` valida (tutte le chiavi, niente vuoti, array lunghi come l'originale) e inserisce il blocco TS come bozza + la riga in `CONTENUTI` + il codice in `BOZZE_NON_VERIFICATE`; `verifica <xx>` toglie il codice dal registro dopo la revisione umana | testa del file |
| il criterio | verde se `tradotte ≥ attesi − 2`, cioè **≥ 34** | `criteri/voce-186.mjs` |
| chi consuma il registro delle bozze | **nessuno**: la pagina legge `contenutiPerLingua` (`:286-288`) e `LINGUE_TRADOTTE` (`:292`); `BOZZE_NON_VERIFICATE` è registrato e provato, mai mostrato | `git grep` su `src/app/(marketing)/roadmap` |
| la prova del ramo | `tests/roadmap-traduzioni-326.test.ts`, 3/3, con l'asserzione della -BIS: ogni codice in `BOZZE_NON_VERIFICATE` esiste in `CONTENUTI` | ramo |

## 2. Cosa fare, in quest'ordine (tre commit)

**Commit 1 — le 26 lingue, col meccanismo e non a mano.** Per ciascuno dei
26 codici della landing che mancano (i 36 meno en, it, es, fr, de, pt, ru,
zh: li ricavi da `landing-locales.ts`, non da una lista tua): `estrai`, riempi
il JSON con la traduzione **dall'inglese** (la base, come ha ordinato Marco),
`applica`. Ogni lingua entra come **bozza**, mai come verificata: la revisione
umana non è tua. Regole della traduzione: registro informale, i nomi propri e
i termini di prodotto restano (Immaginia, Pro, Ultra, Planner, Studio Video),
niente inglese lasciato dentro dove la lingua ha la parola (la lezione
dell'incarico 169: 4 chiavi di accessibilità erano rimaste in inglese in 5
lingue). Le lingue da destra a sinistra (ar, he, fa se ci sono) restano
testo: la direzione la dà la pagina, non il contenuto. Misura in ricevuta: il
criterio deve dire `verde` con il numero.

**Commit 2 — l'avviso di bozza che si vede.** Nella pagina della roadmap
(`src/app/(marketing)/roadmap/`), quando la lingua servita sta in
`BOZZE_NON_VERIFICATE`, sopra il contenuto compare una riga discreta,
tradotta in quella lingua: «Questa traduzione è una bozza automatica, non
ancora rivista da una persona. L'originale è in inglese» con il collegamento
a `/en_us/roadmap`. Una chiave i18n nuova (`roadmap.avvisoBozza`, o il nome
della famiglia che già esiste lì) in **tutti i 36 dizionari**, con traduzione
vera. Il marketing resta chiaro nei due temi (voce 199): niente colori nuovi,
`text-muted-foreground` o il ruolo che la pagina usa già per le note.
Per `en` e `it` l'avviso non compare, e la prova lo pretende.

**Commit 3 — la prova e il cancello.** `tests/roadmap-traduzioni-326.test.ts`
cresce: (a) per ogni lingua della landing esiste un blocco in `CONTENUTI`
(tolleranza ≤ 2, la stessa del criterio) e nessun valore è vuoto o uguale
alla stringa inglese quando l'inglese e la lingua differiscono per
costruzione — **controllo positivo**: una fixture con un valore lasciato in
inglese arrossisce; (b) la pagina mostra l'avviso per una lingua in bozza e
non per `en`/`it` (render in stringa, idioma della 181). E `npm run test:i18n`
a zero difetti per la chiave nuova.

Fuori territorio: la 183 (i percorsi `/{locale}/` delle altre pagine), i
registri, `package.json`, `landing-locales.ts` (le lingue sono quelle),
la revisione umana delle bozze (`verifica` non si lancia: resta a chi rilegge).

## 3. Cancelli prima della consegna

```
npm run typecheck && npm run lint
npm run test:unit            # nessun «not ok»
npm run test:i18n            # 0 difetti (la chiave nuova in 36 dizionari)
node criteri/voce-186.mjs    # esito: verde, con «34+ lingue su 36»
npm run test:budgets         # contenuti.ts cresce di ~26 × 100 righe: è una pagina server, non il pacchetto dell'editor — se un tetto si muove, lo dichiari e non lo alzi
```

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 4. La ricevuta

Tre sha, il numero di lingue prima/dopo, l'uscita del criterio, l'esito delle
prove col controllo positivo, i cancelli con l'uscita, e l'elenco delle 26
lingue con una riga ciascuna su una scelta di traduzione difficile (così chi
rilegge sa dove guardare). Se il meccanismo `applica` rifiuta un JSON e non
capisci perché, fermati e scrivilo con il messaggio esatto: l'arresto con la
misura è una consegna.
